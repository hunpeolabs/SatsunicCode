import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> graph=list(d.get("graph"));int n=graph.size();List<List<Integer>> reverse=new ArrayList<>();for(int i=0;i<n;i++)reverse.add(new ArrayList<>());int[] degree=new int[n];List<Integer> q=new ArrayList<>();for(int i=0;i<n;i++){long[] ns=arr(graph.get(i));degree[i]=ns.length;if(ns.length==0)q.add(i);for(long v:ns)reverse.get((int)v).add(i);}for(int i=0;i<q.size();i++)for(int v:reverse.get(q.get(i)))if(--degree[v]==0)q.add(v);Collections.sort(q);return q;
    }
}

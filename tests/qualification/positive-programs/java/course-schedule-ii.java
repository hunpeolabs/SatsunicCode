import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<Integer> kahn(int n,Object raw){List<List<Integer>> graph=new ArrayList<>();for(int i=0;i<n;i++)graph.add(new ArrayList<>());int[] degree=new int[n];for(Object x:list(raw)){long[] e=arr(x);graph.get((int)e[1]).add((int)e[0]);degree[(int)e[0]]++;}List<Integer> q=new ArrayList<>();for(int i=0;i<n;i++)if(degree[i]==0)q.add(i);for(int i=0;i<q.size();i++)for(int v:graph.get(q.get(i)))if(--degree[v]==0)q.add(v);return q;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Integer> q=kahn((int)num(d.get("numCourses")),d.get("prerequisites"));return q.size()==num(d.get("numCourses"))?q:List.of();
    }
}

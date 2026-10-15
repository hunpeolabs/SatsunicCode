import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<List<Integer>> adj(int n,Object raw,boolean directed){List<List<Integer>> a=new ArrayList<>();for(int i=0;i<n;i++)a.add(new ArrayList<>());for(Object x:list(raw)){long[] e=arr(x);a.get((int)e[0]).add((int)e[1]);if(!directed)a.get((int)e[1]).add((int)e[0]);}return a;}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("n"));long seats=num(d.get("seats"));List<List<Integer>> a=adj(n,d.get("roads"),false);int[] parent=new int[n];Arrays.fill(parent,-1);List<Integer> q=new ArrayList<>();q.add(0);for(int i=0;i<q.size();i++)for(int v:a.get(q.get(i)))if(v!=parent[q.get(i)]){parent[v]=q.get(i);q.add(v);}long[] size=new long[n];Arrays.fill(size,1);long fuel=0;for(int i=q.size()-1;i>0;i--){int v=q.get(i);fuel+=(size[v]+seats-1)/seats;size[parent[v]]+=size[v];}return fuel;
    }
}

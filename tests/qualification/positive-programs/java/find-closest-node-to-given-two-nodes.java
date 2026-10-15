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
long[] edges=arr(d.get("edges"));int[][] dist=new int[2][edges.length];for(int row=0;row<2;row++){Arrays.fill(dist[row],-1);int v=(int)num(d.get(row==0?"node1":"node2")),step=0;while(v!=-1&&dist[row][v]==-1){dist[row][v]=step++;v=(int)edges[v];}}int best=Integer.MAX_VALUE,answer=-1;for(int i=0;i<edges.length;i++)if(dist[0][i]>=0&&dist[1][i]>=0){int x=Math.max(dist[0][i],dist[1][i]);if(x<best){best=x;answer=i;}}return answer;
    }
}

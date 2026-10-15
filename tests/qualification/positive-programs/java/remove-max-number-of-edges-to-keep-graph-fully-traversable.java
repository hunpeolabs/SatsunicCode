import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class DSU{int[] p,size;DSU(int n){p=new int[n];size=new int[n];for(int i=0;i<n;i++){p[i]=i;size[i]=1;}}int find(int x){while(x!=p[x]){p[x]=p[p[x]];x=p[x];}return x;}boolean union(int a,int b){a=find(a);b=find(b);if(a==b)return false;if(size[a]<size[b]){int t=a;a=b;b=t;}p[b]=a;size[a]+=size[b];return true;}}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("n")),used=0;DSU a=new DSU(n),b=new DSU(n);List<Object> edges=list(d.get("edges"));for(Object raw:edges){long[] e=arr(raw);if(e[0]==3){boolean x=a.union((int)e[1]-1,(int)e[2]-1),y=b.union((int)e[1]-1,(int)e[2]-1);if(x||y)used++;}}for(Object raw:edges){long[] e=arr(raw);if(e[0]==1?a.union((int)e[1]-1,(int)e[2]-1):e[0]==2&&b.union((int)e[1]-1,(int)e[2]-1))used++;}for(int i=0;i<n;i++)if(a.find(i)!=a.find(0)||b.find(i)!=b.find(0))return -1;return edges.size()-used;
    }
}
